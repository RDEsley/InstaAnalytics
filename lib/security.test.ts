import { isAllowedImageUrl, proxiedImage } from './image';
import { csvCell } from './export';

describe('isAllowedImageUrl (proxy de imagens)', () => {
  test.each([
    'https://scontent-gru1-1.cdninstagram.com/v/t51/abc.jpg?x=1',
    'https://instagram.fgru5-1.fna.fbcdn.net/v/abc.jpg',
  ])('aceita CDN da Meta: %s', (url) => expect(isAllowedImageUrl(url)).toBe(true));

  test.each([
    'http://scontent.cdninstagram.com/a.jpg', // sem HTTPS
    'https://evil.com/a.jpg',
    'https://cdninstagram.com.evil.com/a.jpg',
    'https://evilcdninstagram.com/a.jpg',
    'https://scontent.cdninstagram.com:8443/a.jpg', // porta
    'https://user:pass@scontent.cdninstagram.com/a.jpg',
    'https://169.254.169.254/latest/meta-data',
    'file:///etc/passwd',
    'not a url',
    123,
    undefined,
  ])('recusa %p', (url) => expect(isAllowedImageUrl(url)).toBe(false));

  test('proxiedImage codifica a URL', () => {
    expect(proxiedImage('https://a.cdninstagram.com/x.jpg?a=1&b=2')).toBe(
      '/api/image?url=https%3A%2F%2Fa.cdninstagram.com%2Fx.jpg%3Fa%3D1%26b%3D2'
    );
    expect(proxiedImage('https://evil.com/x.jpg')).toBeUndefined();
  });
});

describe('csvCell (CSV injection)', () => {
  test('neutraliza fórmulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });
  test('escapa aspas, vírgulas e quebras de linha', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('linha\nnova')).toBe('"linha\nnova"');
  });
  test('números e vazios', () => {
    expect(csvCell(10)).toBe('10');
    expect(csvCell(null)).toBe('');
  });
});
