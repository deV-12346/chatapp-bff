import { Transform, Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from "class-validator";
import { groupRoles } from "src/modules/chat/model/conversation_participant.model";
export class UserDto{
    @IsNumber()
    @IsNotEmpty()
    userId!:number;
    
    @IsNotEmpty()
    @IsString()
    role!:groupRoles
} 
export class CreateGroup {
    @IsString()
    @IsNotEmpty()
    @MinLength(4)
    @MaxLength(100)
    groupName!:string;
   

    @IsString()
    @IsOptional()
    @MinLength(10)
    @MaxLength(200)
    groupDescription?:string;
    
    @Transform(({value})=>{
    try {
        console.log(value)
        const parsed = typeof value === 'string' ? JSON.parse(value) : value;
        return parsed.map((u: any) => {
        const dto = new UserDto();
        dto.userId = Number(u.userId); 
        dto.role = u.role;
        return dto;
    });
    } catch (error) {
        console.log("errr")
        return value
    }
    })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({each:true})
    @Type(()=>UserDto)
    users!: UserDto[];
}