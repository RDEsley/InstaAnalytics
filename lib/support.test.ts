import { donationCode, parseDonation } from './support/donation';
import { buildPixCode, crc16 } from './support/pix';

describe('código Pix', () => {
  test('CRC16 e exemplo do Banco Central', () => {
    expect(crc16('123456789')).toBe('29B1');
    expect(
      buildPixCode({ key: '123e4567-e12b-12d1-a456-426655440000', receiverName: 'Fulano de Tal', receiverCity: 'BRASILIA' })
    ).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'
    );
  });

  test('doação identifica a origem e tem CRC válido', () => {
    for (const code of [donationCode(null), donationCode(10)]) {
      expect(code).toContain('0514INSTAANALYTICS');
      expect(code).toContain('5924RICHARD ESLEY S OLIVEIRA');
      expect(crc16(code.slice(0, -4))).toBe(code.slice(-4));
    }
    expect(donationCode(10)).toContain('540510.00');
    expect(donationCode(null)).not.toContain('5405');
  });

  test('valor digitado nunca toma ponto por milhar', () => {
    expect(parseDonation('15,50')).toBe(15.5);
    expect(parseDonation(' 7 ')).toBe(7);
    for (const t of ['1.500', '1,500', 'abc', '', '0', '5000,01', '-5']) expect(parseDonation(t)).toBeNull();
  });
});
