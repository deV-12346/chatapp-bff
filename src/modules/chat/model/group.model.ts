import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  PrimaryKey,
  Table,
  Model
} from 'sequelize-typescript';
import { UserModel } from 'src/modules/users/model/user.model';
export interface ConvoGroupAttributes {
  group_id: number;
  group_name: string;
  group_description?: string | null;
  image?: string | null;
  created_by: number;
  created_at?: Date;
  updated_at?: Date;
}
@Table({
  tableName: 'convo_group',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class ConvoGroupModel extends Model<ConvoGroupAttributes,Partial<ConvoGroupAttributes>> {
  @PrimaryKey
  @AutoIncrement
  @Column({
    type: DataType.INTEGER,
    field: 'group_id',
  })
  group_id!: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    field: 'group_name',
  })
  group_name!: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'group_description',
  })
  group_description?: string | null;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'image',
  })
  image?: string | null;

  @ForeignKey(() => UserModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'created_by',
  })
  created_by!: number;
  @BelongsTo(() => UserModel, 'created_by')
  creator!: UserModel;
}
