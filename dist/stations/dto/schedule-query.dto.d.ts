export declare class ScheduleQueryDto {
    from?: string;
    to?: string;
}
export interface BookedSlot {
    socketId: string;
    socketLabel: string;
    startTime: Date;
    endTime: Date;
    status: string;
}
export interface StationSchedule {
    stationId: string;
    from: Date;
    to: Date;
    bookedSlots: BookedSlot[];
}
