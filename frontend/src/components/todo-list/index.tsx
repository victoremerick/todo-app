import { EmptyState } from "../../lib/placeholders/empty-state";
import { ErrorPlaceholder } from "../../lib/placeholders/error-placeholder";
import { LoadingPlaceholder } from "../../lib/placeholders/loading-placeholder";
import { Footer } from "../footer";
import { TodoItem } from "../todo-item";
import styles from "./todo-list.module.css";
import { useTodos } from "./use-todos";
import { Priority } from "../../lib/api";
import { useState } from "react";

type PriorityFilter = "all" | Priority;

const filters: Array<{ value: PriorityFilter; label: string }> = [
    { value: "all", label: "Todas" },
    { value: "low", label: "Baixa" },
    { value: "medium", label: "Média" },
    { value: "high", label: "Alta" },
];

export function TodoList() {
    const { status, data } = useTodos();
    const [filter, setFilter] = useState<PriorityFilter>("all");
    if (status === "error") {
        return (
            <div className={styles.wrapper}>
                <ErrorPlaceholder />
            </div>
        );
    }
    if (status === "pending") {
        return (
            <div className={styles.wrapper}>
                <LoadingPlaceholder />
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className={styles.wrapper}>
                <EmptyState />
            </div>
        );
    }

    const visibleTodos = filter === "all" ? data : data.filter((todo) => todo.priority === filter);

    return (
        <div className={styles.wrapper}>
            <div className={styles.filters} aria-label="Filtrar por prioridade">
                {filters.map(({ value, label }) => (
                    <button
                        key={value}
                        type="button"
                        className={filter === value ? styles.activeFilter : styles.filter}
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <ul className={styles.todoList}>
                {visibleTodos.map((todo) => (
                    <li key={todo.id}>
                        <TodoItem todo={todo} />
                    </li>
                ))}
            </ul>
            <Footer todos={data} />
        </div>
    );
}
