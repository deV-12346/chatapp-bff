import {
  Model,
  Table,
  Column,
  DataType,
  ForeignKey,
  PrimaryKey,
  BelongsTo,
} from 'sequelize-typescript';

import { MessageModel } from './message.model';
import { UserModel } from 'src/modules/users/model/user.model';

export interface SeenByAttributes {
  msg_id: number;
  u_id: number;
  seen_at?: Date;
}

@Table({
  tableName: 'seen_by',
  timestamps: false,
})
export class SeenByModel extends Model<SeenByAttributes,Partial<SeenByAttributes>> {

  @PrimaryKey
  @ForeignKey(() => MessageModel)
  @Column({
    type: DataType.INTEGER,
    field: 'msg_id',
  })
  msg_id!: number;

  @PrimaryKey
  @ForeignKey(() => UserModel)
  @Column({
    type: DataType.INTEGER,
    field: 'u_id',
  })
  u_id!: number;

  @Column({
    type: DataType.DATE,
    defaultValue: DataType.NOW,
    field: 'seen_at',
  })
  seen_at!: Date;

  @BelongsTo(() => MessageModel, 'msg_id')
  message!: MessageModel;

  @BelongsTo(() => UserModel, 'u_id')
  user!: UserModel;
}