// Load test Aksaraku (production build lokal, port 3000).
// Jalankan: k6 run tests/load.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE || 'http://localhost:3000';

export const options = {
  scenarios: {
    // Tahap 1: naik bertahap ke 20 pengguna virtual
    ramp: {
      executor: 'ramping-vus',
      stages: [
        { duration: '20s', target: 20 },
        { duration: '40s', target: 20 },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
      exec: 'browse',
    },
    // Tahap 2: spike singkat 50 VU
    spike: {
      executor: 'ramping-arrival-rate',
      timeUnit: '1s',
      preAllocatedVUs: 60,
      stages: [
        { duration: '10s', target: 10 },   // hangat
        { duration: '20s', target: 50 },   // lonjakan
        { duration: '10s', target: 0 },
      ],
      startTime: '75s',
      exec: 'hitHome',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],            // <1% error
    http_req_duration: ['p(95)<1500'],         // 95% di bawah 1.5s
  },
};

export function browse() {
  // Perilaku pembaca: lihat daftar -> buka satu sajak -> arsip
  const list = http.get(`${BASE}/puisi`);
  check(list, { 'puisi 200': (r) => r.status === 200 });

  // Ambil ID sajak pertama dari HTML halaman /puisi
  const m = list.body.match(/\/puisi\/([a-f0-9-]{36})/);
  if (m) {
    const poem = http.get(`${BASE}/puisi/${m[1]}`);
    check(poem, { 'detail sajak 200': (r) => r.status === 200 });
    // tracker view (dibatasi rate limit server, respons selalu aman)
    http.post(`${BASE}/api/poems/${m[1]}/view`, null, { headers: { Origin: BASE } });
  }

  const archive = http.get(`${BASE}/arsip`);
  check(archive, { 'arsip 200': (r) => r.status === 200 });

  sleep(1);
}

export function hitHome() {
  const res = http.get(BASE);
  check(res, { 'home 200': (r) => r.status === 200 });
}
