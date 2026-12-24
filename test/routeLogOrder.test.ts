import { describe, expect, it } from 'bun:test';
import type { ServerLogger } from '@asenajs/asena/logger';
import { HttpMethod } from '@asenajs/asena/web-types';
import { Ergenecore, ErgenecoreWebsocketAdapter } from '../lib';

const logger: ServerLogger = { info: () => {}, warn: () => {}, error: () => {}, profile: () => {} };

describe('route log', () => {
  it('lists controllers in code unit order in every section', async () => {
    const adapter = new Ergenecore(logger, new ErgenecoreWebsocketAdapter(logger));

    const http = async (controllerName: string) => {
      await adapter.registerRoute({
        method: HttpMethod.GET,
        path: `/${controllerName}`,
        middlewares: [],
        handler: () => new Response(),
        staticServe: undefined,
        controllerName,
        controllerBasePath: `/${controllerName}`,
      } as any);
    };

    const socket = async (controllerName: string) => {
      await adapter.registerWebsocketRoute({
        path: controllerName,
        middlewares: [],
        websocketService: { namespace: controllerName } as any,
        controllerName,
      });
    };

    for (const name of ['aHttp', 'BHttp', 'aMixed', 'BMixed']) await http(name);

    for (const name of ['aMixed', 'BMixed', 'aSocket', 'BSocket']) await socket(name);

    for (const name of ['aPage', 'BPage']) adapter.registerHTMLRoute(`/${name}`, {}, name, `/${name}`);

    const log = Bun.stripANSI(adapter['buildControllerBasedLog']());
    const names = Array.from(log.matchAll(/^ {2}(\S+) \(/gm), (match) => match[1]);

    expect(names).toEqual(['BHttp', 'aHttp', 'BMixed', 'aMixed', 'BSocket', 'aSocket', 'BPage', 'aPage']);
  });
});
