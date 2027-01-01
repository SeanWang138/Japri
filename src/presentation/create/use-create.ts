import { createCreateStore } from "@/application/create-store";
import { bindStore } from "@/presentation/app-shell/workspace";

export const useCreate = bindStore(createCreateStore);

export const useSentLink = () =>
  useCreate(({ prepared, links }) => {
    const status = links?.find(({ address }) => address === prepared?.vault.address)?.status;
    if (status === "claimed") return "claimed";
    return status === "returned" || status === "swept" ? "taken-back" : "open";
  });
