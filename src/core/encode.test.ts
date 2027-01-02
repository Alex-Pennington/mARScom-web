import { describe, expect, it } from 'vitest';
import { encode } from './api';


describe('encode', () => {
  it('sends yes/no as Y/N and drops undefined fields', () => {
    expect(encode('list', { dir: 'in', mine: true, hide_delivered: false, limit: 20, after_id: undefined })).toEqual({ cmd: 'list', dir: 'in', mine: 'Y', hide_delivered: 'N', limit: 20 });
  });
});