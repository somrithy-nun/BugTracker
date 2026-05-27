import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './comment.entity';
import { CreateCommentDto, UpdateCommentDto } from './dto';

@Injectable()
export class CommentsService {
  constructor(@InjectRepository(Comment) private readonly comments: Repository<Comment>) {}

  findAll(ticketId?: string) {
    return this.comments.find({
      where: ticketId ? { ticketId } : {},
      order: { createdAt: 'ASC' }
    });
  }

  async findOne(id: string) {
    const comment = await this.comments.findOneBy({ id });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    return comment;
  }

  create(dto: CreateCommentDto, authorId: string) {
    return this.comments.save(this.comments.create({ ...dto, authorId }));
  }

  async update(id: string, dto: UpdateCommentDto) {
    const comment = await this.findOne(id);
    comment.body = dto.body;
    return this.comments.save(comment);
  }

  async remove(id: string) {
    const comment = await this.findOne(id);
    await this.comments.remove(comment);
    return { deleted: true };
  }
}
