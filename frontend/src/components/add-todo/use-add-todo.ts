import { useQueryClient, useMutation, UseMutationResult } from "@tanstack/react-query";
import { validateResponse, AddTodoCommand, TodoTO, ApiError, normalizeTodo } from "../../lib/api";

export function useAddTodo(): UseMutationResult<TodoTO, ApiError, AddTodoCommand> {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (command: AddTodoCommand) =>
            fetch("/api/todos", {
                method: "POST",
                body: JSON.stringify(command),
                headers: { accept: "application/json", "content-type": "application/json" },
            }).then((response) => validateResponse(response, normalizeTodo)),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
    });
}
