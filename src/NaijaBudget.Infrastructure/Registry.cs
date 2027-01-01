using System.Text.Json;
using Npgsql;
using NaijaBudget.Application;
namespace NaijaBudget.Infrastructure;

public class Registry(NpgsqlDataSource db)
{
    public async Task<List<Draft>> List(Staff user)
    {
        await using var cmd=db.CreateCommand("SELECT body::text FROM authoring.draft WHERE body->>'State'=$1 ORDER BY created DESC LIMIT 100");
        cmd.Parameters.AddWithValue(user.State);
        await using var rows=await cmd.ExecuteReaderAsync();
        var items=new List<Draft>();
        while(await rows.ReadAsync())items.Add(JsonSerializer.Deserialize<Draft>(rows.GetString(0))!);
        return items;
    }

    public async Task Save(Staff actor,byte[]? bytes,Guid id,string command,string note)
    {
        await using var conn=await db.OpenConnectionAsync();
        await using var tx=await conn.BeginTransactionAsync();
        async Task<object?> Run(string sql,params object[] args)
        {
            await using var cmd=new NpgsqlCommand(sql,conn,tx);
            foreach(var arg in args)cmd.Parameters.AddWithValue(arg);
            return await cmd.ExecuteScalarAsync();
        }
        Draft d;
        if(bytes!=null){
            d=Draft.Import(bytes,actor);
            await Run("INSERT INTO authoring.draft(id,digest,body) VALUES ($1,$2,$3::jsonb)",d.Id,d.Hash,JsonSerializer.Serialize(d));
        }else{
            var raw=await Run("SELECT body::text FROM authoring.draft WHERE id=$1 FOR UPDATE",id);
            if(raw is not string body)throw new UnauthorizedAccessException();
            d=JsonSerializer.Deserialize<Draft>(body)!.Decide(actor,command,note);
            await Run("UPDATE authoring.draft SET body=$2::jsonb WHERE id=$1",id,JsonSerializer.Serialize(d));
            if(d.Status=="Published")
                await Run("INSERT INTO published.release(id,body) VALUES ($1,$2::jsonb)",id,JsonSerializer.Serialize(d.ProjectPublic()));
        }
        await Run("INSERT INTO authoring.audit(revision,event) VALUES ($1,$2::jsonb)",d.Id,JsonSerializer.Serialize(d.Events[^1]));
        await tx.CommitAsync();
    }

    public async Task<bool> Session(Guid id,string name,string action,long step=0)
    {
        var sql=action switch {
            "create"=>"""
            WITH fresh AS (
            INSERT INTO authoring.otp(staff,counter) VALUES ($2,$3)
            ON CONFLICT(staff) DO UPDATE SET counter=excluded.counter
            WHERE authoring.otp.counter < excluded.counter RETURNING staff)
            INSERT INTO authoring.sessions(id,staff,expires) SELECT $1,staff,now()+interval '30 minutes' FROM fresh RETURNING true
            """,
            "end"=>"DELETE FROM authoring.sessions WHERE id=$1 AND staff=$2 RETURNING true",
            _=>"SELECT true FROM authoring.sessions WHERE id=$1 AND staff=$2 AND expires>now()"};
        await using var cmd=db.CreateCommand(sql);
        cmd.Parameters.AddWithValue(id);
        cmd.Parameters.AddWithValue(name);
        if(action=="create")cmd.Parameters.AddWithValue(step);
        return await cmd.ExecuteScalarAsync() is true;
    }
}
