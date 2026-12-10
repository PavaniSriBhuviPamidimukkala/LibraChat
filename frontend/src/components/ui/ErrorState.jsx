import Alert from "./Alert";
import Button from "./Button";

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="grid gap-3">
      <Alert>{message}</Alert>
      {onRetry && (
        <div>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
