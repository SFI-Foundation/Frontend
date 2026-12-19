/* Public directory contract only. No authenticated payloads or approval cache. */
(function (root) {
  'use strict';
  const validId = value => typeof value === 'string' && /^[a-z0-9_-]{3,64}$/.test(value);
  const catalogId = value => Number.isInteger(value) && value > 0 && value <= 2147483647;
  class DirectoryError extends Error {
    constructor(kind) { super(kind); this.kind = kind; }
  }
  function profile(row) {
    if (!row || !validId(row.manufacturer_id) || typeof row.display_name !== 'string' || !row.display_name.trim() || row.verification_status !== 'approved') throw new DirectoryError('response');
    const result = { manufacturer_id: row.manufacturer_id, display_name: row.display_name, verification_status: 'approved' };
    for (const key of ['website', 'contact_name', 'email', 'phone', 'address']) {
      if (typeof row[key] === 'string' && row[key].trim()) result[key] = row[key];
    }
    return result;
  }
  function specification(row) {
    if (!row || !catalogId(row.id) || typeof row.spec_number !== 'string' || typeof row.product_name !== 'string' || row.verification_status !== 'approved') throw new DirectoryError('response');
    return { id: row.id, spec_number: row.spec_number, product_name: row.product_name, verification_status: 'approved' };
  }
  function website(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  }
  function client({ api, fetch: get = root.fetch.bind(root) }) {
    async function json(path, signal) {
      signal?.throwIfAborted();
      const controller = new root.AbortController();
      const abort = () => controller.abort();
      signal?.addEventListener('abort', abort, { once: true });
      const timeout = root.setTimeout(abort, 15000);
      try {
        const response = await get(api.replace(/\/$/, '') + path, { signal: controller.signal, cache: 'no-store', credentials: 'omit', headers: { Accept: 'application/json' } });
        if (!response.ok) throw new DirectoryError(response.status === 404 ? 'unavailable' : response.status === 503 ? 'service' : 'http');
        return await response.json();
      } catch (error) {
        if (signal?.aborted) throw error;
        throw error instanceof DirectoryError ? error : new DirectoryError('network');
      } finally {
        root.clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
      }
    }
    async function list(path, normalize, signal) {
      const items = [], seen = new Set();
      let total, limit = 200;
      // At most 100 sequential requests / 20,000 records. Never show a partial list.
      for (let page = 1; page <= 100; page++) {
        let data;
        try { data = await json(`${path}?page=${page}&limit=${limit}`, signal); }
        catch (error) { if (page > 1 && !signal?.aborted) throw new DirectoryError('pagination'); throw error; }
        signal?.throwIfAborted();
        if (!Array.isArray(data.items) || !Number.isInteger(data.total) || data.total < 0 || data.total > 20000 || data.page !== page || !Number.isInteger(data.limit) || data.limit < 1 || data.limit > limit || data.items.length > data.limit || (total !== undefined && total !== data.total) || (page > 1 && data.limit !== limit)) throw new DirectoryError('pagination');
        total = data.total; limit = data.limit;
        for (const row of data.items) {
          const value = normalize(row), id = value.manufacturer_id ?? value.id;
          if (seen.has(id)) throw new DirectoryError('pagination');
          seen.add(id); items.push(value);
        }
        if (items.length === total) return items;
        if (items.length > total || data.items.length !== limit) throw new DirectoryError('pagination');
      }
      throw new DirectoryError('pagination');
    }
    return {
      bySpec(id, signal) { if (!catalogId(id)) throw new DirectoryError('unavailable'); return list(`/specs/${id}/manufacturers`, profile, signal); },
      async profile(id, signal) { if (!validId(id)) throw new DirectoryError('unavailable'); return profile(await json(`/manufacturers/${encodeURIComponent(id)}`, signal)); },
      specifications(id, signal) { if (!validId(id)) throw new DirectoryError('unavailable'); return list(`/manufacturers/${encodeURIComponent(id)}/specifications`, specification, signal); }
    };
  }
  root.SFIManufacturerDirectory = { client, validId, catalogId, website, profile, specification, DirectoryError };
})(typeof window === 'undefined' ? globalThis : window);
