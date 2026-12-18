import { redirect } from 'next/navigation';

/** Schedule is now the "Day" tab of Calendar. */
export default function SchedulePage() {
  redirect('/calendar?view=day');
}
