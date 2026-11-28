-- HTTP requests from the scheduled queue consumer use Supabase's pg_net extension.
create extension if not exists pg_net;
