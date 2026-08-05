import { computed } from 'vue';

type PfdFixtureDictItem = {
  id: number;
  value: string;
  name: string;
  label: string;
  orderNum: number;
  enabled: boolean;
  tags: string[];
};

export function useDict() {
  return {
    dict: {
      get: (_typeKey: string) => computed<PfdFixtureDictItem[]>(() => []),
      refresh: async (_typeKeys?: string[]) => ({}),
    },
  };
}
