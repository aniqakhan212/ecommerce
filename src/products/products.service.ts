import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItemEntity, ProductEntity } from '../common/entities';

const DEFAULT_COLORS = ['#e0e7ff', '#c7d2fe'];

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly productsRepo: Repository<ProductEntity>,
    @InjectRepository(CartItemEntity)
    private readonly cartItemsRepo: Repository<CartItemEntity>,
  ) {}

  async findAll(query: { tag?: string; q?: string; sort?: string } = {}) {
    const qb = this.productsRepo.createQueryBuilder('product');

    if (query.tag) {
      qb.andWhere('LOWER(product.tag) = LOWER(:tag)', { tag: query.tag });
    }
    if (query.q) {
      qb.andWhere('LOWER(product.name) LIKE LOWER(:q)', { q: `%${query.q}%` });
    }

    if (query.sort === 'price_asc') {
      qb.orderBy('product.price', 'ASC');
    } else if (query.sort === 'price_desc') {
      qb.orderBy('product.price', 'DESC');
    } else if (query.sort) {
      throw new BadRequestException('sort must be price_asc or price_desc');
    } else {
      qb.orderBy('product.id', 'ASC');
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<ProductEntity> {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async create(data: {
    name: string;
    price: number;
    icon: string;
    tag: string;
    rating: number;
    colors?: string[];
  }): Promise<ProductEntity> {
    const entity = this.productsRepo.create({
      ...data,
      colors: data.colors ?? DEFAULT_COLORS,
    });
    return this.productsRepo.save(entity);
  }

  async update(
    id: number,
    data: Partial<{
      name: string;
      price: number;
      icon: string;
      tag: string;
      rating: number;
      colors: string[];
    }>,
  ): Promise<ProductEntity> {
    const existing = await this.findOne(id);
    Object.assign(existing, data);
    return this.productsRepo.save(existing);
  }

  async remove(id: number): Promise<void> {
    const existing = await this.findOne(id);
    await this.cartItemsRepo.delete({ productId: id });
    await this.productsRepo.remove(existing);
  }
}
