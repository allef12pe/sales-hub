import { ApiProperty } from "@nestjs/swagger";

export class LoginCallbackDto {
  @ApiProperty({
    description: "Token de acesso retornado pelo Supabase após OAuth do Google",
    example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  })
  supabaseAccessToken!: string;
}
