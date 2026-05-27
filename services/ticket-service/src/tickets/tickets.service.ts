import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateTicketDto, UpdateTicketDto } from './dto';
import { Ticket } from './ticket.entity';

@Injectable()
export class TicketsService {
  constructor(@InjectRepository(Ticket) private readonly tickets: Repository<Ticket>) {}

  findAll(projectId?: string) {
    return this.tickets.find({
      where: projectId ? { projectId } : {},
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: string) {
    const ticket = await this.tickets.findOneBy({ id });
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    return ticket;
  }

  create(dto: CreateTicketDto, reporterId: string) {
    return this.tickets.save(this.tickets.create({ ...dto, reporterId }));
  }

  async update(id: string, dto: UpdateTicketDto) {
    const ticket = await this.findOne(id);
    Object.assign(ticket, dto);
    return this.tickets.save(ticket);
  }

  async remove(id: string) {
    const ticket = await this.findOne(id);
    await this.tickets.remove(ticket);
    return { deleted: true };
  }
}
