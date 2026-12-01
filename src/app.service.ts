import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'inventario-api',
      timestamp: new Date().toISOString(),
    };
  }
}
