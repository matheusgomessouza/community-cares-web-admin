// A test that sets process.env.TZ in the test sandbox does not change the time
// zone of Intl. The time zone must be set before Jest starts the workers, or
// the date tests pass on a machine in Brasília and fail in UTC.
export default function globalSetup() {
  process.env.TZ = "UTC";
}
