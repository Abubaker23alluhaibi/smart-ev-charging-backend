import { IsMongoId } from 'class-validator';

export class JoinStationDto {
  @IsMongoId()
  stationId: string;
}
