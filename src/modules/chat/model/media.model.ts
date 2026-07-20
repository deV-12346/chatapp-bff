import { AutoIncrement, BelongsTo, Column, DataType, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { MessageModel } from "./message.model";
export enum resource_type{
    image="image",
    video='video',
    file="file"
}
export interface MediaModelAttributes{
    m_id:number,
    url:string;
    public_id:string;
    msg_id?:number;
    created_at?: Date;
    updated_at?: Date;
}
@Table({
    tableName:"multimedia",
    timestamps:true,
    createdAt:"created_at",
    updatedAt:"updated_at"
}) 
export class MediaModel extends Model<MediaModelAttributes,Partial<MediaModelAttributes>>{
    @AutoIncrement
    @PrimaryKey
    @Column({
        type:DataType.INTEGER,
        field:"id"
    })
    m_id!:number

    @Column({
        type:DataType.TEXT,
        allowNull:false,
        field:"url"
    })
    url!:string;

    @Column({
        type:DataType.TEXT,
        allowNull:false,
        field:"public_id"
    })
    public_id!:string;
 
    @ForeignKey(() => MessageModel)
    @Column({
        type:DataType.INTEGER,
        allowNull:true,
        field:"msg_id"
    })
    msg_id!:string;
    @BelongsTo(() => MessageModel, 'msg_id')
    conversation!: MessageModel;
    
    @Column({
        type:DataType.ENUM(...Object.values(resource_type)),
        defaultValue:resource_type.image,
        allowNull:false
    })
    type!:resource_type
} 