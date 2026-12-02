import { IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Deleting an account is destructive and irreversible, so the caller has to
 * prove they still control the session's password. Re-authentication also
 * limits the damage of a stolen, still-valid token.
 */
export class DeleteAccountDto {
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}
