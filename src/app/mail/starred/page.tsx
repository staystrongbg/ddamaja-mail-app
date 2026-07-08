export default function StarredPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-3">
        <h1 className="text-lg font-semibold">Starred</h1>
      </div>
      <div className="flex flex-1 items-center justify-center text-gray-500">
        <p>No starred emails yet</p>
      </div>
    </div>
  );
}
