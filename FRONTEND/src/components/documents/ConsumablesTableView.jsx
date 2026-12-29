import React, { useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Package, Eye, Edit3, Trash2 } from 'lucide-react';
import { DEFAULT_BRAND } from '../../constants/branding';
import ChartJsCanvas from '../charts/ChartJsCanvas';

const DONUT_PALETTE = [
  '#0284C7', // Blue
  '#22C55E', // Green
  '#F87171', // Coral
  '#FACC15', // Yellow
  '#4F46E5', // Indigo
  '#38BDF8', // Sky
  '#F97316', // Orange
  '#F43F5E', // Rose
  '#10B981', // Emerald
  '#A1887F', // Taupe
];

function formatCompactPeso(v) {
  const n = Number(v) || 0;
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₱${(n / 1_000).toFixed(1)}K`;
  return `₱${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function formatFullPeso(v) {
  return `₱${(Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default React.memo(function ConsumablesTableView({
  filteredItems = [],
  onViewItem,
  onEditItem,
  onDeleteItem,
  isAdmin,
  isLight,
  isMobile = false,
  activeNav,
  styles,
  palette
}) {
  const p = palette || DEFAULT_BRAND.palette;
  const navSub = (activeNav?.subCategory || '').toLowerCase();
  const isPetc = navSub.includes('petc') || navSub.includes('office');
  const isKnoah = navSub.includes('knoah');
  const isRedGoose = navSub.includes('red');

  const tableTitle = isPetc
    ? 'PETC Office Supplies'
    : isKnoah
      ? 'Knoah Mari Store Consumables'
      : isRedGoose
        ? 'Red Goose Store Consumables'
        : (activeNav?.label?.replace('Consumables > ', '') || 'Consumables & Supplies');

  const getParticulars = (item, idx) => {
    const preview = item.previewData || {};
    return item.title || preview.particulars || item.fileName?.replace(/\.item$/i, '') || `Item ${idx + 1}`;
  };

  return (
    <View style={{ flex: 1, flexDirection: 'column' }}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={true} contentContainerStyle={{ padding: isMobile ? 12 : 16, gap: isMobile ? 12 : 16, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: isLight ? p.soft : `rgba(${p.rgb}, 0.15)`, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: isLight ? p.softBorder : `rgba(${p.rgb}, 0.3)` }}>
                <Package size={18} color={p.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: isLight ? '#0f172a' : '#f8fafc' }}>{tableTitle}</Text>
                <Text style={{ fontSize: 11, color: isLight ? '#64748b' : '#94a3b8', marginTop: 2 }}>Inventory register based on official receipts & sales invoices</Text>
              </View>
            </View>
          </View>
        </View>

        <ConsumablesDonutCard
          items={filteredItems}
          getParticulars={getParticulars}
          title="Consumables by Item"
          subtitle="Share of stored supplies by item"
          isLight={isLight}
          isMobile={isMobile}
        />

        <ConsumablesRecordTable
          items={filteredItems}
          isLight={isLight}
          isMobile={isMobile}
          styles={styles}
          p={p}
          onViewItem={onViewItem}
          onEditItem={onEditItem}
          onDeleteItem={onDeleteItem}
          isAdmin={isAdmin}
        />
      </ScrollView>
    </View>
  );
});

function ConsumablesDonutCard({ items, getParticulars, title, subtitle, isLight, isMobile }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const { slices, totalValue, usingQtyFallback } = useMemo(() => {
    const map = new Map();
    let sumAmt = 0;
    let sumQty = 0;

    items.forEach((item, idx) => {
      const label = String(getParticulars(item, idx) || 'Unspecified').trim();
      const preview = item.previewData || {};
      const amt = parseFloat(item.amount) || parseFloat(preview.amount) || 0;
      const qty = parseFloat(item.quantity ?? preview.quantity ?? 1) || 1;
      sumAmt += Math.max(0, amt);
      sumQty += Math.max(0, qty);

      const cur = map.get(label) || { label, amount: 0, qty: 0 };
      cur.amount += Math.max(0, amt);
      cur.qty += Math.max(0, qty);
      map.set(label, cur);
    });

    const useQty = sumAmt <= 0 && sumQty > 0;
    const rawList = [...map.values()]
      .map(entry => ({
        ...entry,
        metric: useQty ? entry.qty : entry.amount,
      }))
      .filter(e => e.metric > 0)
      .sort((a, b) => b.metric - a.metric);

    const top = rawList.slice(0, 9);
    const rest = rawList.slice(9);
    if (rest.length > 0) {
      top.push({
        label: 'Other',
        amount: rest.reduce((s, r) => s + r.amount, 0),
        qty: rest.reduce((s, r) => s + r.qty, 0),
        metric: rest.reduce((s, r) => s + r.metric, 0),
      });
    }

    const total = top.reduce((s, e) => s + e.metric, 0);
    const colored = top.map((entry, idx) => ({
      ...entry,
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      pct: total > 0 ? Math.round((entry.metric / total) * 100) : 0,
      exactPct: total > 0 ? (entry.metric / total) * 100 : 0,
    }));

    return { slices: colored, totalValue: total, usingQtyFallback: useQty };
  }, [items, getParticulars]);

  const slicesRef = useRef(slices);
  slicesRef.current = slices;

  const pctLabelsPlugin = useMemo(() => ({
    id: 'consumablesSlicePctLabels',
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      if (!meta?.data?.length) return;
      const { ctx } = chart;
      ctx.save();
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      meta.data.forEach((arc, idx) => {
        const slice = slicesRef.current[idx];
        if (!slice) return;
        const sweep = (arc.endAngle ?? 0) - (arc.startAngle ?? 0);
        // Only draw % label inside slices wide enough to fit cleanly
        if (sweep < 0.28) return;
        const midAngle = ((arc.startAngle ?? 0) + (arc.endAngle ?? 0)) / 2;
        const r = ((arc.innerRadius ?? 0) + (arc.outerRadius ?? 0)) / 2;
        const x = arc.x + Math.cos(midAngle) * r;
        const y = arc.y + Math.sin(midAngle) * r;
        ctx.fillText(`${slice.pct}%`, x, y);
      });

      ctx.restore();
    },
  }), []);

  const borderSep = isLight ? '#ffffff' : '#1e293b';

  const chartData = useMemo(() => ({
    labels: slices.map(s => s.label),
    datasets: [
      {
        data: slices.map(s => s.metric),
        backgroundColor: slices.map((s, idx) => (
          hoverIdx == null || hoverIdx === idx ? s.color : `${s.color}55`
        )),
        hoverBackgroundColor: slices.map(s => s.color),
        borderColor: borderSep,
        borderWidth: slices.length > 1 ? 2 : 0,
        hoverOffset: 6,
      },
    ],
  }), [slices, hoverIdx, borderSep]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '46%',
    animation: { duration: 480, easing: 'easeOutQuart' },
    layout: { padding: 8 },
    onHover: (event, elements) => {
      const target = event?.native?.target;
      if (target) target.style.cursor = elements?.length ? 'pointer' : 'default';
      if (elements && elements.length > 0) {
        const idx = elements[0].index;
        setHoverIdx(prev => (prev === idx ? prev : idx));
      } else {
        setHoverIdx(prev => (prev !== null ? null : prev));
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#e2e8f0',
        bodyColor: '#ffffff',
        padding: 10,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          label: (ctx) => {
            const s = slicesRef.current[ctx.dataIndex];
            if (!s) return '';
            if (usingQtyFallback) return ` ${s.qty.toLocaleString()} units (${s.exactPct.toFixed(1)}%)`;
            return ` ${formatFullPeso(s.amount)} (${s.exactPct.toFixed(1)}%)`;
          },
        },
      },
    },
  }), [usingQtyFallback]);

  const cardBg = isLight ? '#ffffff' : '#1e293b';
  const cardBorder = isLight ? '#e2e8f0' : '#334155';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  return (
    <View
      style={{
        backgroundColor: cardBg,
        borderWidth: 1,
        borderColor: cardBorder,
        borderRadius: 14,
        padding: isMobile ? 16 : 20,
        gap: 14,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: textPrimary }}>{title}</Text>
          <Text style={{ fontSize: 12, color: textMuted }}>{subtitle}</Text>
        </View>
        {totalValue > 0 ? (
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: isLight ? '#f1f5f9' : '#0f172a', borderWidth: 1, borderColor: cardBorder }}>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: textPrimary, fontVariant: ['tabular-nums'] }}>
              {usingQtyFallback ? `${totalValue.toLocaleString()} total units` : `Total ${formatFullPeso(totalValue)}`}
            </Text>
          </View>
        ) : null}
      </View>

      {slices.length === 0 ? (
        <View style={{ paddingVertical: 32, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: textMuted }}>
            No stored consumables to chart yet.
          </Text>
        </View>
      ) : (
        <View style={{ alignItems: 'center', gap: 16 }}>
          <View style={{ width: isMobile ? 185 : 220, height: isMobile ? 185 : 220 }}>
            <ChartJsCanvas
              type="doughnut"
              data={chartData}
              options={chartOptions}
              plugins={[pctLabelsPlugin]}
              updateMode="none"
              width={isMobile ? 185 : 220}
              height={isMobile ? 185 : 220}
              accessibilityLabel="Consumables distribution donut chart"
            />
          </View>

          {/* Two-column centered legend matching the reference layout */}
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))',
              columnGap: 20,
              rowGap: 8,
            }}
          >
            {slices.map((slice, idx) => {
              const isActive = hoverIdx === idx;
              return (
                <button
                  key={`${slice.label}-${idx}`}
                  type="button"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => setHoverIdx(prev => (prev === idx ? null : idx))}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 6px',
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: isActive ? (isLight ? '#f8fafc' : '#0f172a') : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 999,
                      backgroundColor: slice.color,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? textPrimary : textMuted,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    {slice.label}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: textPrimary,
                      fontVariantNumeric: 'tabular-nums',
                      flexShrink: 0,
                    }}
                  >
                    {usingQtyFallback ? `${slice.qty}` : formatCompactPeso(slice.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        </View>
      )}
    </View>
  );
}

function ConsumablesRecordTable({ items, isLight, isMobile = false, styles, p, onViewItem, onEditItem, onDeleteItem, isAdmin }) {
  const totalItems = items.length;
  const totalQty = items.reduce((sum, item) => sum + (parseFloat(item.quantity ?? item.previewData?.quantity) || 0), 0);
  const totalAmount = items.reduce((sum, item) => sum + (parseFloat(item.amount ?? item.previewData?.amount) || 0), 0);

  const parseConsumableRow = (item, idx) => {
    const preview = item.previewData || {};
    const itemNumber = item.itemNo || preview.itemNo || `${idx + 1}`;
    const dateVal = item.receiptDate || preview.date || item.scannedDate || item.createdAt || '-';
    const particulars = item.title || preview.particulars || item.fileName?.replace(/\.item$/i, '') || '-';
    const supplier = item.supplier || preview.supplier || (item.establishment && item.establishment !== item.entity ? item.establishment : '') || '-';
    const orSiNo = item.orSiNo || preview.orSiNo || preview.or_si_no || '-';
    const rawQty = item.quantity ?? preview.quantity ?? 1;
    const qty = isNaN(parseFloat(rawQty)) ? 1 : parseFloat(rawQty);
    const unitMeasure = item.unit || preview.unitMeasure || 'pcs';
    const amount = parseFloat(item.amount) || parseFloat(preview.amount) || 0;
    const unitCost = parseFloat(item.unitCost) || parseFloat(preview.unitCost) || (qty > 0 && amount > 0 ? (amount / qty) : 0);
    const rawStatus = (item.status || preview.status || (qty <= 0 ? 'No Stock' : 'In Stock')).toLowerCase();
    const isNoStock = rawStatus.includes('out') || rawStatus.includes('no') || qty <= 0;
    const isLowStock = !isNoStock && rawStatus.includes('low');
    const stockColor = isNoStock ? '#ef4444' : isLowStock ? '#f97316' : '#10b981';
    const stockLabel = isNoStock ? 'No Stock' : isLowStock ? 'Low Stock' : 'In Stock';
    return { itemNumber, dateVal, particulars, supplier, orSiNo, qty, unitMeasure, amount, unitCost, isNoStock, isLowStock, stockColor, stockLabel };
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: isMobile ? 12 : 16, flexWrap: 'wrap', paddingHorizontal: 2 }}>
        <MiniStat label="ITEMS" value={String(totalItems)} isLight={isLight} valueColor={isLight ? '#0f172a' : '#f8fafc'} />
        <Divider isLight={isLight} />
        <MiniStat label="TOTAL QTY" value={totalQty.toLocaleString()} isLight={isLight} valueColor={p.primary} />
        <Divider isLight={isLight} />
        <MiniStat label="TOTAL VALUE" value={`₱${totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} isLight={isLight} valueColor="#10b981" />
      </View>

      {items.length === 0 ? (
        <View style={{ paddingVertical: 44, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: isLight ? '#ffffff' : '#1e293b', borderRadius: 12, borderWidth: 1, borderColor: isLight ? '#e2e8f0' : '#334155' }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: isLight ? p.soft : `rgba(${p.rgb}, 0.15)`, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Package size={28} color={p.primary} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: isLight ? '#0f172a' : '#f8fafc', marginBottom: 6, textAlign: 'center' }}>No consumables for this filter</Text>
          <Text style={{ fontSize: 13, color: isLight ? '#64748b' : '#94a3b8', textAlign: 'center', maxWidth: 450 }}>
            Try "Show All" or pick a different date/month. New records are added through the Ticket System.
          </Text>
        </View>
      ) : isMobile ? (
        <View style={{ gap: 10 }}>
          {items.map((item, idx) => {
            const row = parseConsumableRow(item, idx);
            return (
              <TouchableOpacity
                key={item.id || idx}
                onPress={() => onViewItem && onViewItem(item)}
                style={{
                  backgroundColor: isLight ? '#ffffff' : '#1e293b',
                  borderWidth: 1,
                  borderColor: isLight ? '#e2e8f0' : '#334155',
                  borderRadius: 12,
                  padding: 12,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: isLight ? '#f1f5f9' : '#0f172a' }}>
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: isLight ? '#64748b' : '#94a3b8', fontVariant: ['tabular-nums'] }}>{`#${row.itemNumber}`}</Text>
                      </View>
                      <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 9999, backgroundColor: row.isNoStock ? 'rgba(239,68,68,0.12)' : row.isLowStock ? 'rgba(249,115,22,0.12)' : 'rgba(16,185,129,0.12)' }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: row.stockColor }}>{row.stockLabel}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: isLight ? '#0f172a' : '#f8fafc' }} numberOfLines={2}>
                      {row.particulars}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: row.amount > 0 ? '#10b981' : (isLight ? '#94a3b8' : '#64748b'), fontVariant: ['tabular-nums'] }}>
                    {row.amount > 0 ? `₱${row.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '₱0.00'}
                  </Text>
                </View>

                <Text style={{ fontSize: 11.5, color: isLight ? '#64748b' : '#94a3b8' }} numberOfLines={1}>
                  {[row.dateVal, row.supplier !== '-' ? row.supplier : null, row.orSiNo !== '-' ? `Ref ${row.orSiNo}` : null].filter(Boolean).join(' · ')}
                </Text>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: isLight ? '#f1f5f9' : '#334155' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: isLight ? p.soft : `rgba(${p.rgb}, 0.12)` }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: p.primary, fontVariant: ['tabular-nums'] }}>
                        {`${row.qty} ${row.unitMeasure}`}
                      </Text>
                    </View>
                    {row.unitCost > 0 ? (
                      <Text style={{ fontSize: 11, color: isLight ? '#64748b' : '#94a3b8', fontVariant: ['tabular-nums'] }}>
                        {`@ ₱${row.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      </Text>
                    ) : null}
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TouchableOpacity
                      style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                      accessibilityRole="button"
                      accessibilityLabel={`View details for ${row.particulars}`}
                      onPress={(e) => { e.stopPropagation?.(); onViewItem && onViewItem(item); }}
                    >
                      <Eye size={14} color={p.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${row.particulars}`}
                      onPress={(e) => { e.stopPropagation?.(); onEditItem && onEditItem(item); }}
                    >
                      <Edit3 size={14} color={isLight ? '#0284c7' : '#38bdf8'} />
                    </TouchableOpacity>
                    {isAdmin && (
                      <TouchableOpacity
                        style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${row.particulars}`}
                        onPress={(e) => { e.stopPropagation?.(); onDeleteItem && onDeleteItem(item.id, item.fileName); }}
                      >
                        <Trash2 size={14} color="#ef4444" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{ minWidth: '100%' }}>
          <View style={[styles.table, { minWidth: 1080, borderWidth: 1, borderColor: isLight ? '#e2e8f0' : '#334155', borderRadius: 12, overflow: 'hidden', backgroundColor: isLight ? '#ffffff' : '#1e293b' }]}>
            <View style={[styles.tableRowHeader, isLight && styles.tableRowHeaderLight, { backgroundColor: isLight ? '#f8fafc' : '#162033', borderBottomWidth: 2, borderBottomColor: p.primary }]}>
              <Text style={[styles.th, { width: 75, textAlign: 'center' }, isLight && styles.thLight]}>ITEM NO.</Text>
              <Text style={[styles.th, { width: 105 }, isLight && styles.thLight]}>DATE</Text>
              <Text style={[styles.th, { flex: 2, minWidth: 210 }, isLight && styles.thLight]}>PARTICULARS</Text>
              <Text style={[styles.th, { flex: 1.3, minWidth: 150 }, isLight && styles.thLight]}>SUPPLIER</Text>
              <Text style={[styles.th, { width: 125 }, isLight && styles.thLight]}>OR / SI NO.</Text>
              <Text style={[styles.th, { width: 75, textAlign: 'right', paddingRight: 8 }, isLight && styles.thLight]}>QTY</Text>
              <Text style={[styles.th, { width: 115, textAlign: 'center' }, isLight && styles.thLight]}>UNIT MEASURE</Text>
              <Text style={[styles.th, { width: 115, textAlign: 'right', paddingRight: 8 }, isLight && styles.thLight]}>UNIT COST</Text>
              <Text style={[styles.th, { width: 130, textAlign: 'right', paddingRight: 14 }, isLight && styles.thLight]}>AMOUNT</Text>
              <Text style={[styles.th, { width: 105, textAlign: 'center' }, isLight && styles.thLight]}>ACTIONS</Text>
            </View>

            {items.map((item, idx) => {
              const row = parseConsumableRow(item, idx);
              const { itemNumber, dateVal, particulars, supplier, orSiNo, qty, unitMeasure, amount, unitCost, isNoStock, isLowStock, stockColor, stockLabel } = row;

              return (
              <TouchableOpacity
                key={item.id || idx}
                style={[styles.tableRow, isLight && styles.tableRowLight, idx % 2 === 1 && (isLight ? styles.tableRowAltLight : styles.tableRowAlt), { minHeight: 46 }]}
                onPress={() => onViewItem && onViewItem(item)}
              >
                <View style={{ width: 75, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: isLight ? '#f8fafc' : '#0f172a' }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: isLight ? '#64748b' : '#94a3b8', fontVariant: ['tabular-nums'] }}>{itemNumber}</Text>
                  </View>
                </View>

                <Text style={[styles.td, { width: 105, fontSize: 12, fontVariant: ['tabular-nums'] }, isLight && styles.tdLight]} numberOfLines={1}>{dateVal}</Text>

                <View style={{ flex: 2, minWidth: 210, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 10 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 9999, backgroundColor: stockColor, flexShrink: 0 }} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.td, { fontWeight: '700', color: isLight ? '#0f172a' : '#f8fafc', fontSize: 13, flexShrink: 1 }]} numberOfLines={1}>{particulars}</Text>
                      <View style={{ paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 9999, backgroundColor: isNoStock ? 'rgba(239,68,68,0.12)' : isLowStock ? 'rgba(249,115,22,0.12)' : 'rgba(16,185,129,0.12)' }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: stockColor }}>{stockLabel}</Text>
                      </View>
                    </View>
                    {item.notes ? <Text style={{ fontSize: 10, color: isLight ? '#64748b' : '#94a3b8' }} numberOfLines={1}>{item.notes}</Text> : null}
                  </View>
                </View>

                <Text style={[styles.td, { flex: 1.3, minWidth: 150, paddingRight: 8, fontSize: 12 }, isLight && styles.tdLight]} numberOfLines={1}>{supplier}</Text>

                <View style={{ width: 125, paddingRight: 8, justifyContent: 'center' }}>
                  <Text style={[styles.td, { fontFamily: 'monospace', fontWeight: '600', fontSize: 12, color: isLight ? '#0369a1' : '#38bdf8' }]} numberOfLines={1}>{orSiNo}</Text>
                </View>

                <Text style={[styles.td, { width: 75, textAlign: 'right', paddingRight: 8, fontWeight: '700', fontSize: 13, fontVariant: ['tabular-nums'] }, isLight && styles.tdLight]}>{qty}</Text>

                <View style={{ width: 115, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: isLight ? p.soft : `rgba(${p.rgb}, 0.12)`, borderWidth: 1, borderColor: isLight ? p.softBorder : `rgba(${p.rgb}, 0.3)` }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: p.primary }}>{unitMeasure}</Text>
                  </View>
                </View>

                <Text style={[styles.td, { width: 115, textAlign: 'right', paddingRight: 8, fontSize: 12, color: isLight ? '#475569' : '#cbd5e1', fontVariant: ['tabular-nums'] }]}>
                  {unitCost > 0 ? `₱${unitCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
                </Text>

                <Text style={[styles.td, { width: 130, textAlign: 'right', paddingRight: 14, fontWeight: '800', color: amount > 0 ? '#10b981' : (isLight ? '#94a3b8' : '#64748b'), fontSize: 13, fontVariant: ['tabular-nums'] }]}>
                  {amount > 0 ? `₱${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '₱0.00'}
                </Text>

                <View style={{ width: 105, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <TouchableOpacity
                    style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    accessibilityRole="button"
                    accessibilityLabel={`View details for ${particulars}`}
                    onPress={(e) => { e.stopPropagation?.(); onViewItem && onViewItem(item); }}
                    title="View Consumable Details"
                  >
                    <Eye size={14} color={p.primary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${particulars}`}
                    onPress={(e) => { e.stopPropagation?.(); onEditItem && onEditItem(item); }}
                    title="Edit Consumable Item"
                  >
                    <Edit3 size={14} color={isLight ? '#0284c7' : '#38bdf8'} />
                  </TouchableOpacity>

                  {isAdmin && (
                    <TouchableOpacity
                      style={[styles.btnActionIcon, isLight && styles.btnActionIconLight, { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }]}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${particulars}`}
                      onPress={(e) => { e.stopPropagation?.(); onDeleteItem && onDeleteItem(item.id, item.fileName); }}
                      title="Delete Consumable Item"
                    >
                      <Trash2 size={14} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function MiniStat({ label, value, isLight, valueColor }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      <Text style={{ fontSize: 10, fontWeight: '800', color: isLight ? '#64748b' : '#94a3b8', letterSpacing: 0.4 }}>{label}</Text>
      <Text style={{ fontSize: 15, fontWeight: '800', color: valueColor, fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
}

function Divider({ isLight }) {
  return <View style={{ width: 1, height: 14, backgroundColor: isLight ? '#e2e8f0' : '#334155' }} />;
}
