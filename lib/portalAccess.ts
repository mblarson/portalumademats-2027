export async function verifyPortalAccess(area: 'admin' | 'presence', password: string) {
  try {
    const response = await fetch('/api/portal-access', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({area, password})
    });
    return response.status === 204;
  } catch {
    return false;
  }
}
