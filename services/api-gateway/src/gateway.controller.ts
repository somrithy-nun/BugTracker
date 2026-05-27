import {
  All,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  HttpException,
  HttpStatus,
  Param,
  Query,
  Req,
  Res,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import axios, { AxiosError, Method } from 'axios';
import { Request, Response } from 'express';
import { manageRoles, readRoles, Role, writeRoles } from './roles';
import { GatewayUser } from './types';

const routePolicy: Record<string, Partial<Record<string, Role[]>>> = {
  projects: {
    GET: readRoles,
    POST: manageRoles,
    PATCH: manageRoles,
    DELETE: [Role.Admin]
  },
  tickets: {
    GET: readRoles,
    POST: writeRoles,
    PATCH: writeRoles,
    DELETE: manageRoles
  },
  comments: {
    GET: readRoles,
    POST: writeRoles,
    PATCH: writeRoles,
    DELETE: writeRoles
  },
  auth: {
    GET: readRoles
  }
};

@Controller()
export class GatewayController {
  private readonly services: Record<string, string>;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService
  ) {
    this.services = {
      auth: config.getOrThrow<string>('AUTH_SERVICE_URL'),
      projects: config.getOrThrow<string>('PROJECT_SERVICE_URL'),
      tickets: config.getOrThrow<string>('TICKET_SERVICE_URL'),
      comments: config.getOrThrow<string>('COMMENT_SERVICE_URL')
    };
  }

  @All(':service')
  proxyRoot(
    @Param('service') service: string,
    @Req() req: Request,
    @Res() res: Response,
    @Headers('authorization') authorization?: string,
    @Body() body?: unknown,
    @Query() query?: Record<string, unknown>
  ) {
    return this.proxy(service, '', req, res, authorization, body, query);
  }

  @All(':service/*')
  proxyNested(
    @Param('service') service: string,
    @Req() req: Request,
    @Res() res: Response,
    @Headers('authorization') authorization?: string,
    @Body() body?: unknown,
    @Query() query?: Record<string, unknown>
  ) {
    const nestedPath = req.path.replace(`/${service}`, '');
    return this.proxy(service, nestedPath, req, res, authorization, body, query);
  }

  private async proxy(
    service: string,
    nestedPath: string,
    req: Request,
    res: Response,
    authorization?: string,
    body?: unknown,
    query?: Record<string, unknown>
  ) {
    const baseUrl = this.services[service];
    if (!baseUrl) {
      throw new HttpException(
        {
          statusCode: HttpStatus.NOT_FOUND,
          message: 'Unknown service route'
        },
        HttpStatus.NOT_FOUND
      );
    }

    const method = req.method.toUpperCase();
    const isPublicAuthRoute = service === 'auth' && ['POST'].includes(method);
    const user = isPublicAuthRoute ? undefined : this.validateAuthorization(authorization);

    if (user) {
      this.authorize(service, method, user.role);
    }

    try {
      const response = await axios.request({
        baseURL: baseUrl,
        url: `/${service}${nestedPath}`,
        method: method as Method,
        data: body,
        params: query,
        headers: this.forwardHeaders(user)
      });

      return res.status(response.status).json(response.data);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const status = axiosError.response?.status ?? HttpStatus.BAD_GATEWAY;
        const data = this.toErrorResponse(status, axiosError.response?.data);
        return res.status(status).json(data);
      }
      throw error;
    }
  }

  private validateAuthorization(authorization?: string): GatewayUser {
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Authentication is required to access this resource'
      });
    }

    try {
      return this.jwt.verify<GatewayUser>(authorization.slice(7));
    } catch {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Your session has expired. Please sign in again.'
      });
    }
  }

  private authorize(service: string, method: string, role: Role) {
    const allowedRoles = routePolicy[service]?.[method];
    if (allowedRoles && !allowedRoles.includes(role)) {
      throw new ForbiddenException({
        statusCode: HttpStatus.FORBIDDEN,
        message: 'You do not have permission to access this resource'
      });
    }
  }

  private forwardHeaders(user?: GatewayUser) {
    return user
      ? {
          'x-user-id': user.sub,
          'x-user-email': user.email,
          'x-user-role': user.role
        }
      : {};
  }

  private toErrorResponse(statusCode: number, upstreamData: unknown) {
    if (this.isErrorPayload(upstreamData)) {
      const message = Array.isArray(upstreamData.message) ? upstreamData.message.join(', ') : upstreamData.message;
      return {
        statusCode: upstreamData.statusCode ?? statusCode,
        message
      };
    }

    return {
      statusCode,
      message: statusCode === HttpStatus.BAD_GATEWAY ? 'Upstream service unavailable' : 'Request failed'
    };
  }

  private isErrorPayload(data: unknown): data is { statusCode?: number; message: string | string[] } {
    return Boolean(data && typeof data === 'object' && 'message' in data);
  }
}
