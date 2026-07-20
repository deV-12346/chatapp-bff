import { Model,BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { ConverstionModel } from './converstion.model';
import { UserModel } from 'src/modules/users/model/user.model';
export interface ConversationParticipantAttributes {
  conversation_id: number;
  user_id: number;
  role: groupRoles
  created_at?: Date;
}
export enum groupRoles {
    member="member",
    admin="admin",
}
@Table({
  tableName: 'conversation_participant',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
})
export class ConversationParticipantModel extends Model<ConversationParticipantAttributes ,Partial<ConversationParticipantAttributes>> {
  @ForeignKey(() => ConverstionModel)
  @Column({ 
    type: DataType.INTEGER, 
    primaryKey: true ,
    field:"conversation_id"
   })
  conversation_id!: number;

  @ForeignKey(() => UserModel)
  @Column({ 
    type:DataType.INTEGER, 
    primaryKey: true ,
    field:"u_id"
   })
  user_id!: number;
  
  @Column({
    type:DataType.ENUM(...Object.values(groupRoles)),
    defaultValue:groupRoles.member,
    field:"role"
  })
  role!:groupRoles;
  @BelongsTo(() => ConverstionModel, 'conversation_id')
  conversation!: ConverstionModel;

  @BelongsTo(() => UserModel, 'u_id')
  user!: UserModel;
}
