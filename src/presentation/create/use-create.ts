import { createCreateStore } from "@/application/create-store";
import { japriGateway } from "@/infrastructure/japri-gateway";

export const useCreate = createCreateStore(japriGateway);

export const useSentLink = () =>
  useCreate(({ prepared, links }) => {
    const status = links?.find(({ address }) => address === prepared?.vault.address)?.status;
    if (status === "claimed") return "claimed";
    return status === "returned" || status === "swept" ? "taken-back" : "open";
  });
