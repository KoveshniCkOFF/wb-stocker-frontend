export default function StocksTable({ data }) {
  return <pre>{JSON.stringify(data, null, 2)}</pre>;
}
