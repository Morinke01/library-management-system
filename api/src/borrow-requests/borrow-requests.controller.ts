import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard)
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  @Post()
  create(@Req() req: { user: { userId: number } }, @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(req.user.userId, dto);
  }

  @Get('mine')
  findMine(@Req() req: { user: { userId: number } }) { return this.service.findMine(req.user.userId); }

  @Get('waitlist/mine')
  findMyWaitlist(@Req() req: { user: { userId: number } }) { return this.service.findMyWaitlist(req.user.userId); }

  @Post('waitlist')
  joinWaitlist(@Req() req: { user: { userId: number } }, @Body() dto: CreateBorrowRequestDto) {
    return this.service.joinWaitlist(req.user.userId, dto.bookId);
  }

  @Patch('waitlist/:id/cancel')
  cancelWaitlist(@Req() req: { user: { userId: number } }, @Param('id', ParseIntPipe) id: number) {
    return this.service.cancelWaitlist(req.user.userId, id);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles('LIBRARIAN')
  findAll() { return this.service.findAll(); }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('LIBRARIAN')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.service.update(id, dto);
  }
}
