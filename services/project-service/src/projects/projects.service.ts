import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProjectDto, UpdateProjectDto } from './dto';
import { Project } from './project.entity';

@Injectable()
export class ProjectsService {
  constructor(@InjectRepository(Project) private readonly projects: Repository<Project>) {}

  findAll() {
    return this.projects.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const project = await this.projects.findOneBy({ id });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  create(dto: CreateProjectDto, ownerId: string) {
    return this.projects.save(this.projects.create({ ...dto, ownerId }));
  }

  async update(id: string, dto: UpdateProjectDto) {
    const project = await this.findOne(id);
    Object.assign(project, dto);
    return this.projects.save(project);
  }

  async remove(id: string) {
    const project = await this.findOne(id);
    await this.projects.remove(project);
    return { deleted: true };
  }
}
