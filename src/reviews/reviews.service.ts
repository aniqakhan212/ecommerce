import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReviewEntity, UserEntity } from '../common/entities';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(ReviewEntity)
    private readonly reviewsRepo: Repository<ReviewEntity>,
  ) {}

  async findAll(query: { stars?: string } = {}): Promise<ReviewEntity[]> {
    const where: Record<string, any> = {};
    if (query.stars) {
      where.stars = Number(query.stars);
    }
    return this.reviewsRepo.find({
      where,
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<ReviewEntity> {
    const review = await this.reviewsRepo.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  async create(
    user: UserEntity | null,
    data: { name?: string; stars: number; text: string },
  ): Promise<ReviewEntity> {
    const reviewerName = data.name?.trim() || user?.name;
    if (!reviewerName) {
      throw new BadRequestException('name is required for anonymous reviews');
    }

    const review = this.reviewsRepo.create({
      userId: user ? user.id : null,
      name: reviewerName,
      stars: data.stars,
      text: data.text.trim(),
    });
    return this.reviewsRepo.save(review);
  }

  private assertOwner(user: UserEntity, review: ReviewEntity): void {
    if (user.role !== 'admin' && review.userId !== user.id) {
      throw new ForbiddenException('You can only change your own reviews');
    }
  }

  async update(
    user: UserEntity,
    id: number,
    data: { stars?: number; text?: string },
  ): Promise<ReviewEntity> {
    const review = await this.findOne(id);
    this.assertOwner(user, review);
    Object.assign(review, data);
    return this.reviewsRepo.save(review);
  }

  async remove(user: UserEntity, id: number): Promise<void> {
    const review = await this.findOne(id);
    this.assertOwner(user, review);
    await this.reviewsRepo.remove(review);
  }
}
