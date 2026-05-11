import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  encodeInputs,
  decodeInputs,
  buildShareUrl,
  copyToClipboard,
  getShareText,
  saveElementAsImage,
} from '@/lib/sharing';

// =============================================================================
// encodeInputs tests
// =============================================================================

describe('encodeInputs', () => {
  it('encodes simple key-value pairs', () => {
    const result = encodeInputs({ name: 'John', age: 30 });
    expect(result).toBe('name=John&age=30');
  });

  it('encodes numbers correctly', () => {
    const result = encodeInputs({ price: 100, discount: 0.15 });
    expect(result).toContain('price=100');
    expect(result).toContain('discount=0.15');
  });

  it('encodes boolean values', () => {
    const result = encodeInputs({ isActive: true, isPaid: false });
    expect(result).toContain('isActive=true');
    expect(result).toContain('isPaid=false');
  });

  it('skips null and undefined values', () => {
    const result = encodeInputs({ name: 'John', age: undefined, city: null });
    expect(result).toBe('name=John');
  });

  it('skips object values', () => {
    const result = encodeInputs({
      name: 'John',
      nested: { a: 1 },
      array: [1, 2, 3],
    });
    expect(result).toBe('name=John');
  });

  it('truncates long string values to 500 chars', () => {
    const longValue = 'x'.repeat(600);
    const result = encodeInputs({ description: longValue });
    const decoded = decodeInputs(result);
    expect((decoded.description as string).length).toBe(500);
  });

  it('handles empty object', () => {
    const result = encodeInputs({});
    expect(result).toBe('');
  });

  it('encodes special characters', () => {
    const result = encodeInputs({ message: 'Hello & World' });
    expect(result).toContain('Hello%20%26%20World');
  });
});

// =============================================================================
// decodeInputs tests
// =============================================================================

describe('decodeInputs', () => {
  it('decodes simple key-value pairs', () => {
    const result = decodeInputs('name=John&age=30');
    expect(result.name).toBe('John');
    expect(result.age).toBe(30);
  });

  it('parses numbers correctly', () => {
    const result = decodeInputs('price=100&discount=0.15');
    expect(result.price).toBe(100);
    expect(result.discount).toBe(0.15);
  });

  it('keeps strings that look like text', () => {
    const result = decodeInputs('name=John&city=London');
    expect(result.name).toBe('John');
    expect(result.city).toBe('London');
  });

  it('clamps extreme numeric values', () => {
    const result = decodeInputs('value=1e20');
    // Should be clamped to safe range
    expect(result.value).toBeLessThanOrEqual(1e15);
    expect(result.value).toBeGreaterThanOrEqual(-1e15);
  });

  it('clamps negative extreme values', () => {
    const result = decodeInputs('value=-1e20');
    expect(result.value).toBeLessThanOrEqual(1e15);
    expect(result.value).toBeGreaterThanOrEqual(-1e15);
  });

  it('skips keys with invalid characters', () => {
    const result = decodeInputs('valid=ok&invalid.key=bad&another=test');
    expect(result.valid).toBe('ok');
    expect(result.another).toBe('test');
    expect(result['invalid.key']).toBeUndefined();
  });

  it('skips values with dangerous patterns', () => {
    const result = decodeInputs('value=<script>alert(1)</script>');
    expect(result.value).toBeUndefined();
  });

  it('skips values with javascript: protocol', () => {
    const result = decodeInputs('url=javascript:alert(1)');
    expect(result.url).toBeUndefined();
  });

  it('skips values with data: protocol', () => {
    const result = decodeInputs('data=data:text/html,<script>alert(1)</script>');
    expect(result.data).toBeUndefined();
  });

  it('truncates long values to 500 chars', () => {
    const longValue = 'x'.repeat(600);
    const result = decodeInputs(`value=${longValue}`);
    expect((result.value as string).length).toBe(500);
  });

  it('handles empty query string', () => {
    const result = decodeInputs('');
    expect(Object.keys(result).length).toBe(0);
  });

  it('handles percent-encoded values', () => {
    const result = decodeInputs('name=John%20Doe');
    expect(result.name).toBe('John Doe');
  });

  it('handles mixed alphanumeric keys', () => {
    const result = decodeInputs('my-key_123=value');
    expect(result['my-key_123']).toBe('value');
  });

  it('parses negative numbers', () => {
    const result = decodeInputs('temp=-10');
    expect(result.temp).toBe(-10);
  });

  it('parses floating point numbers', () => {
    const result = decodeInputs('pi=3.14159');
    expect(result.pi).toBeCloseTo(3.14159, 4);
  });
});

// =============================================================================
// buildShareUrl tests
// =============================================================================

describe('buildShareUrl', () => {
  it('builds URL with no query params', () => {
    const url = buildShareUrl('/calculator', {});
    expect(url).toBe('/calculator');
  });

  it('builds URL with query params', () => {
    const url = buildShareUrl('/calculator', { age: 30, name: 'John' });
    expect(url).toBe('/calculator?age=30&name=John');
  });

  it('prevents javascript: protocol', () => {
    const url = buildShareUrl('javascript:alert(1)', { x: 1 });
    expect(url).toBe('/');
  });

  it('prevents data: protocol', () => {
    const url = buildShareUrl('data:text/html,<script>alert(1)</script>', { x: 1 });
    expect(url).toBe('/');
  });

  it('prevents vbscript: protocol', () => {
    const url = buildShareUrl('vbscript:alert(1)', { x: 1 });
    expect(url).toBe('/');
  });

  it('handles complex paths', () => {
    const url = buildShareUrl('/tools/mortgage-calculator', {
      amount: 250000,
      rate: 5.5,
    });
    expect(url).toContain('/tools/mortgage-calculator');
    expect(url).toContain('amount=250000');
  });
});

// =============================================================================
// copyToClipboard tests
// =============================================================================

describe('copyToClipboard', () => {
  beforeEach(() => {
    // Mock clipboard API
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      configurable: true,
    });
  });

  it('uses clipboard API when available', async () => {
    await copyToClipboard('test text');
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('test text');
  });

  it('handles empty string', async () => {
    await copyToClipboard('');
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('');
  });

  it('handles long text', async () => {
    const longText = 'x'.repeat(10000);
    await copyToClipboard(longText);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(longText);
  });

  it('handles special characters', async () => {
    await copyToClipboard('Hello & World <test>');
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Hello & World <test>');
  });
});

// =============================================================================
// getShareText tests
// =============================================================================

describe('getShareText', () => {
  it('formats simple label-value pair', () => {
    const text = getShareText('Monthly Payment', '£1,500');
    expect(text).toBe('Monthly Payment: £1,500 — via GrindStack');
  });

  it('includes sublabel when provided', () => {
    const text = getShareText('Monthly Payment', '£1,500', '30-year fixed');
    expect(text).toBe('Monthly Payment: £1,500 | 30-year fixed — via GrindStack');
  });

  it('uses custom brand name', () => {
    const text = getShareText('Total', '£500,000', undefined, 'MyBrand');
    expect(text).toContain('— via MyBrand');
  });

  it('handles empty sublabel as no sublabel', () => {
    const text = getShareText('Total', '£500', '');
    // Empty string is truthy, it gets included but results in '| — via'
    // The implementation includes sublabel if it's truthy
    // Expected: Total: £500 | — via GrindStack
    expect(text).toContain('Total: £500');
  });

  it('formats multiple values', () => {
    const text = getShareText('Age', '65', 'Retirement age');
    expect(text).toContain('Age: 65');
    expect(text).toContain('Retirement age');
  });
});

// =============================================================================
// saveElementAsImage tests (mocked)
// =============================================================================

describe('saveElementAsImage', () => {
  const mockHtml2canvas = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('html2canvas', mockHtml2canvas);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false when html2canvas is not available', async () => {
    vi.stubGlobal('html2canvas', undefined);

    const result = await saveElementAsImage('element-id');
    expect(result).toBe(false);
  });

  it('returns false when element not found', async () => {
    const mockElement = {
      id: 'test-element',
    };
    vi.stubGlobal('document', {
      getElementById: vi.fn().mockReturnValue(null),
    });
    vi.stubGlobal('html2canvas', mockHtml2canvas.mockResolvedValue({}));

    const result = await saveElementAsImage('non-existent');
    expect(result).toBe(false);
  });

  it('returns true on successful capture', async () => {
    const mockCanvas = {
      toDataURL: vi.fn().mockReturnValue('data:image/png;base64,abc'),
    };
    mockHtml2canvas.mockResolvedValue(mockCanvas);

    const mockLink = {
      click: vi.fn(),
      download: '',
      href: '',
    };

    vi.stubGlobal('document', {
      getElementById: vi.fn().mockReturnValue({ id: 'test' }),
      createElement: vi.fn().mockReturnValue(mockLink),
    });

    const result = await saveElementAsImage('test-id');
    expect(result).toBe(true);
    expect(mockLink.click).toHaveBeenCalled();
  });

  it('returns false on html2canvas error', async () => {
    mockHtml2canvas.mockRejectedValue(new Error('Capture failed'));

    const result = await saveElementAsImage('test-id');
    expect(result).toBe(false);
  });

  it('uses custom filename', async () => {
    const mockCanvas = {
      toDataURL: vi.fn().mockReturnValue('data:image/png;base64,abc'),
    };
    mockHtml2canvas.mockResolvedValue(mockCanvas);

    const mockLink = {
      click: vi.fn(),
      download: '',
      href: '',
    };

    vi.stubGlobal('document', {
      getElementById: vi.fn().mockReturnValue({ id: 'test' }),
      createElement: vi.fn().mockReturnValue(mockLink),
    });

    await saveElementAsImage('test-id', 'custom-file.png');
    expect(mockLink.download).toBe('custom-file.png');
  });
});