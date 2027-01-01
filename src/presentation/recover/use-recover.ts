import { createRecoverStore } from "@/application/recover-store";
import { bindStore } from "@/presentation/app-shell/workspace";

export const useRecover = bindStore(createRecoverStore);
