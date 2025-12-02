import { Entity, Column, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "addresses" })
export class Address {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "char", length: 36 })
  user_id: string;

  @Column({ length: 255, nullable: true })
  street: string;

  @Column({ length: 100, nullable: true })
  city: string;

  @Column({ length: 20, nullable: true })
  postal_code: string;
}
