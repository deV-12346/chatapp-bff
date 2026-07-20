import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNotEmpty, IsNumber, isString, IsString, ValidateNested } from "class-validator";
import { resource_type } from "../model/media.model";
export class MediaDto {
    @IsEnum(resource_type)
    type!:resource_type
    
    @IsString()
    secure_url!:string;

    @IsString()
    public_id!:string;
}
export class MessageDto{
    @IsNotEmpty()
    @IsNumber()
    conversationid!:number;

    @IsNotEmpty()
    @IsNumber()
    senderid!:number;

    @IsString()
    message?:string;
    
    @IsNumber()
    to_user_id?:number

    @IsArray()
    @ValidateNested({each:true})
    @Type(()=>MediaDto)
    media!:MediaDto[]

    @IsNumber()
    message_id?:number;
}