import {test} from 'node:test';
import assert from 'node:assert/strict';
import {toArabicDigits} from '../lib/digits.mjs';

test('Thai digits normalize to Arabic digits without changing the rest of the request',()=>{
 assert.equal(toArabicDigits('\u0e50\u0e51\u0e52\u0e53\u0e54\u0e55\u0e56\u0e57\u0e58\u0e59'),'0123456789');
 assert.equal(toArabicDigits('กระดาษ A4 \u0e52 รีม และปากกา 6 ด้าม'),'กระดาษ A4 2 รีม และปากกา 6 ด้าม');
});
