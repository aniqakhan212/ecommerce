import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItemEntity, ProductEntity } from '../common/entities';

const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItemEntity)
    private readonly cartItemsRepo: Repository<CartItemEntity>,
    @InjectRepository(ProductEntity)
    private readonly productsRepo: Repository<ProductEntity>,
  ) {}

  async view(userId: number) {
    const rows = await this.cartItemsRepo.find({
      where: { userId },
      relations: ['product'],
      order: { id: 'ASC' },
    });

    const items = rows
      .filter((row) => Boolean(row.product))
      .map((row) => {
        const p = row.product;
        return {
          productId: p.id,
          name: p.name,
          icon: p.icon,
          price: p.price,
          qty: row.qty,
          lineTotal: round2(p.price * row.qty),
        };
      });

    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      total: round2(items.reduce((s, i) => s + i.lineTotal, 0)),
    };
  }

  async add(userId: number, productId: number, qty = 1) {
    const product = await this.productsRepo.findOne({ where: { id: productId } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    let item = await this.cartItemsRepo.findOne({
      where: { userId, productId },
    });

    if (item) {
      if (item.qty + qty > 99) {
        throw new BadRequestException('Maximum 99 of one product');
      }
      item.qty += qty;
    } else {
      item = this.cartItemsRepo.create({ userId, productId, qty });
    }

    await this.cartItemsRepo.save(item);
    return this.view(userId);
  }

  async setQty(userId: number, productId: number, qty: number) {
    const item = await this.cartItemsRepo.findOne({
      where: { userId, productId },
    });
    if (!item) {
      throw new NotFoundException('That product is not in your cart');
    }
    item.qty = qty;
    await this.cartItemsRepo.save(item);
    return this.view(userId);
  }

  async removeItem(userId: number, productId: number): Promise<void> {
    const item = await this.cartItemsRepo.findOne({
      where: { userId, productId },
    });
    if (!item) {
      throw new NotFoundException('That product is not in your cart');
    }
    await this.cartItemsRepo.remove(item);
  }

  async clear(userId: number): Promise<void> {
    await this.cartItemsRepo.delete({ userId });
  }
}
