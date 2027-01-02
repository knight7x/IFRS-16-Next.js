import { officeSample } from '@/lib/workpapers/sample';
import { bytes } from '@/lib/workpapers/output';
import { sampleFilename } from '@/lib/pricing';

export const dynamic = 'force-static';

export function GET() {
  return new Response(bytes(officeSample().book), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="' + sampleFilename + '"',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  });
}
