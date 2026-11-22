export const ipAddressKeys = {
  all: ["ip-addresses"] as const,

  lists: () => [...ipAddressKeys.all, "list"] as const,

  list: (domainId: number) => [...ipAddressKeys.lists(), domainId] as const,

  details: () => [...ipAddressKeys.all, "detail"] as const,

  detail: (id: number) => [...ipAddressKeys.details(), id] as const,
};
