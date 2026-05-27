import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, UnauthorizedException } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto, UpdateCommentDto } from './dto';

@Controller('comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get()
  findAll(@Query('ticketId') ticketId?: string) {
    return this.comments.findAll(ticketId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.comments.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateCommentDto, @Headers('x-user-id') userId?: string) {
    if (!userId) {
      throw new UnauthorizedException('Missing gateway user context');
    }
    return this.comments.create(dto, userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCommentDto) {
    return this.comments.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.comments.remove(id);
  }
}
