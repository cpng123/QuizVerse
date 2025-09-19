import { fetchZenQuote } from '../../utils/quoteService';
import { isInternetAvailable } from '../../utils/networkUtils';

global.fetch = jest.fn();

jest.mock('../../utils/networkUtils');

describe('fetchZenQuote()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a quote from the API if online and successful', async () => {
    isInternetAvailable.mockResolvedValue(true);
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ q: 'Stay curious.', a: 'Einstein' }],
    });

    const result = await fetchZenQuote();
    expect(result).toBe('Stay curious. — Einstein');
  });

  it('falls back to local quote if offline', async () => {
    isInternetAvailable.mockResolvedValue(false);
    const result = await fetchZenQuote();
    expect(typeof result).toBe('string');
  });

  it('falls back if API response is invalid', async () => {
    isInternetAvailable.mockResolvedValue(true);
    fetch.mockResolvedValueOnce({ ok: true, json: async () => [] });
    const result = await fetchZenQuote();
    expect(typeof result).toBe('string');
  });

  it('falls back if fetch throws an error', async () => {
    isInternetAvailable.mockResolvedValue(true);
    fetch.mockRejectedValueOnce(new Error('Network error'));
    const result = await fetchZenQuote();
    expect(typeof result).toBe('string');
  });
});
