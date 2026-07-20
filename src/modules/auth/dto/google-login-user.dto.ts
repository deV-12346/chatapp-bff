import { IsNotEmpty, IsString, MaxLength, MinLength ,IsEmail, IsBoolean, IsUrl, IsOptional} from "class-validator";

export class GoogleLoginDto {
        @IsString()
        @MinLength(6)
        @MaxLength(10)
        @IsNotEmpty()
        username!: string;
    
        @IsEmail()
        @IsNotEmpty()
        email!: string;

        @IsBoolean()
        @IsNotEmpty()
        verified!:boolean;
        
        @IsUrl()
        @IsOptional()
        profile_picture!:string
}