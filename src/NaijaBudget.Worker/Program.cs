using Npgsql;
using System.Text.RegularExpressions;
if(args is not ["migrate",var path] || Environment.GetEnvironmentVariable("NB_TEST_DATABASE")!="yes")
    throw new Exception("Run migrate <sql file> only against a new, dedicated test database.");
await using var db=new NpgsqlConnection(Environment.GetEnvironmentVariable("MIGRATION_DB"));
await db.OpenAsync();
foreach(var pair in new[]{("nb_reader","READER_PASSWORD"),("nb_staff","STAFF_PASSWORD")}){
    var password=Environment.GetEnvironmentVariable(pair.Item2)??"";
    if(!Regex.IsMatch(password,"^[A-Za-z0-9_-]{30,100}$"))throw new Exception("Use strong, distinct random role passwords.");
    await using var query=new NpgsqlCommand("SELECT 1 FROM pg_roles WHERE rolname=$1",db);
    query.Parameters.AddWithValue(pair.Item1);
    if(await query.ExecuteScalarAsync()==null){
        await using var create=new NpgsqlCommand($"CREATE ROLE {pair.Item1} LOGIN PASSWORD '{password}'",db);
        await create.ExecuteNonQueryAsync();
    }
}
await using var migration=new NpgsqlCommand(File.ReadAllText(path),db);
await migration.ExecuteNonQueryAsync();
Console.WriteLine("Test schema ready.");
