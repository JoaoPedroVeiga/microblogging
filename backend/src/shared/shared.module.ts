import { Global, Module } from '@nestjs/common';
import { HashUtil } from '../common/utils/hash.util';
import { EmailUtil } from '../common/utils/email.util';

@Global()
@Module({
  providers: [HashUtil, EmailUtil],
  exports: [HashUtil, EmailUtil],
})
export class SharedModule {}
