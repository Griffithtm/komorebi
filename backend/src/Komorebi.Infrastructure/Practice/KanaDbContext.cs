using Microsoft.EntityFrameworkCore;

namespace Komorebi.Infrastructure.Practice;

internal sealed class KanaDbContext(DbContextOptions<KanaDbContext> options) : DbContext(options)
{
    public DbSet<KanaRow> StudyItems => Set<KanaRow>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var row = modelBuilder.Entity<KanaRow>();
        row.ToTable("study_item", "public", table => table.ExcludeFromMigrations());
        row.HasKey(item => item.Id);
        row.Property(item => item.Id).HasColumnName("item_id");
        row.Property(item => item.Type).HasColumnName("item_type");
        row.Property(item => item.Glyph).HasColumnName("item_text");
        row.Property(item => item.Script).HasColumnName("script");
        row.Property(item => item.Group).HasColumnName("kana_group");
        row.Property(item => item.Romaji).HasColumnName("romaji");
        row.Property(item => item.RowNo).HasColumnName("row_no");
        row.Property(item => item.ColNo).HasColumnName("col_no");
        row.Property(item => item.StrokeSvgKey).HasColumnName("stroke_svg_key");
        row.Property(item => item.AudioKey).HasColumnName("audio_key");
    }
}

internal sealed class KanaRow
{
    public long Id { get; init; }
    public string Type { get; init; } = "";
    public string Glyph { get; init; } = "";
    public string? Script { get; init; }
    public string? Group { get; init; }
    public string? Romaji { get; init; }
    public short? RowNo { get; init; }
    public short? ColNo { get; init; }
    public string? StrokeSvgKey { get; init; }
    public string? AudioKey { get; init; }
}
