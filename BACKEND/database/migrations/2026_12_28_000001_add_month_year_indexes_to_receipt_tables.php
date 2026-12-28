<?php

use App\Services\ReceiptService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (ReceiptService::ALL_TABLES as $table) {
            if (!Schema::hasTable($table)) {
                continue;
            }

            $existing = collect(Schema::getIndexes($table))->pluck('name')->all();
            $ymIdx = "{$table}_ym_idx";
            $eymIdx = "{$table}_eym_idx";

            Schema::table($table, function (Blueprint $blueprint) use ($existing, $ymIdx, $eymIdx) {
                if (!in_array($ymIdx, $existing, true)) {
                    $blueprint->index(['year', 'month'], $ymIdx);
                }
                if (!in_array($eymIdx, $existing, true)) {
                    $blueprint->index(['entity', 'year', 'month'], $eymIdx);
                }
            });
        }
    }

    public function down(): void
    {
        foreach (ReceiptService::ALL_TABLES as $table) {
            if (!Schema::hasTable($table)) {
                continue;
            }

            $existing = collect(Schema::getIndexes($table))->pluck('name')->all();
            $ymIdx = "{$table}_ym_idx";
            $eymIdx = "{$table}_eym_idx";

            Schema::table($table, function (Blueprint $blueprint) use ($existing, $ymIdx, $eymIdx) {
                if (in_array($ymIdx, $existing, true)) {
                    $blueprint->dropIndex($ymIdx);
                }
                if (in_array($eymIdx, $existing, true)) {
                    $blueprint->dropIndex($eymIdx);
                }
            });
        }
    }
};
