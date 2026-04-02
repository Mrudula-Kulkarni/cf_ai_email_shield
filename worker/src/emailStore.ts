export class EmailStore implements DurableObject {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/emails' && request.method === 'GET') {
      const emails = (await this.state.storage.get<any[]>('emails')) ?? [];
      return new Response(JSON.stringify(emails.slice(-50).reverse()));
    }

    if (url.pathname === '/save' && request.method === 'POST') {
      const email = await request.json() as any;
      const emails = (await this.state.storage.get<any[]>('emails')) ?? [];
      emails.push(email);
      await this.state.storage.put('emails', emails.slice(-100));
      return new Response(JSON.stringify({ success: true }));
    }

    if (url.pathname.startsWith('/delete/') && request.method === 'DELETE') {
      const id = url.pathname.split('/')[2];
      const emails = (await this.state.storage.get<any[]>('emails')) ?? [];
      await this.state.storage.put('emails', emails.filter((e: any) => e.id !== id));
      return new Response(JSON.stringify({ success: true }));
    }

    if (url.pathname === '/delete-all' && request.method === 'DELETE') {
      await this.state.storage.put('emails', []);
      return new Response(JSON.stringify({ success: true }));
    }

    return new Response('Not found', { status: 404 });
  }
}
