import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Auth, CurrentUser } from '../common/decorators';
import { UserEntity } from '../common/entities';
import { ReviewsService } from './reviews.service';

export class CreateReviewDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsInt()
  @Min(1)
  @Max(5)
  stars!: number;

  @IsString()
  @IsNotEmpty()
  text!: string;
}

export class UpdateReviewDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  stars?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;
}

export class ReviewQueryDto {
  @IsOptional()
  @IsIn(['1', '2', '3', '4', '5'])
  stars?: string;
}

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  findAll(@Query() query: ReviewQueryDto) {
    return this.reviewsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.findOne(id);
  }

  @Post()
  @Auth('optionalAuth')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: UserEntity | null,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(user, dto);
  }

  @Put(':id')
  @Auth('auth')
  replace(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.update(user, id, dto);
  }

  @Patch(':id')
  @Auth('auth')
  update(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(user, id, dto);
  }

  @Delete(':id')
  @Auth('auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.reviewsService.remove(user, id);
  }
}
