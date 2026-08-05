export type ModuleConfig = {
  order?: number;
  views?: Array<Record<string, unknown>>;
};

export const service = {
  request: async <T = unknown>(_config: Record<string, unknown>): Promise<T> => {
    throw new Error('PfdHostCoolFixture 仅用于类型检查，不可在运行时调用');
  },
};

export const storage = {
  get: <T = unknown>(_key: string): T | undefined => undefined,
  set: (_key: string, _value: unknown, _expires?: number): void => {},
};
