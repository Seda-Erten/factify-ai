
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function checkNews() {
  const { data, error } = await supabase.from('news').select('category').limit(10)
  console.log('Categories found:', data?.map(d => d.category))
  const { count } = await supabase.from('news').select('*', { count: 'exact', head: true })
  console.log('Total news count:', count)
}

checkNews()
