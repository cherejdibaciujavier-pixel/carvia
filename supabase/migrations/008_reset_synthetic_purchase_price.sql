-- ---------------------------------------------------------------------------
-- 8. Remove the synthetic purchase price
-- ---------------------------------------------------------------------------
-- Some vehicles were created with a placeholder purchase price of 2000, which
-- made every value, depreciation and true-cost figure look real while being
-- invented. A purchase price of 0 is the honest "not entered" state: the UI
-- shows an em dash and a "Set purchase price" prompt instead of a number.

update public.vehicles
set purchase_price = 0,
    current_estimated_value = 0
where purchase_price = 2000;

comment on column public.vehicles.purchase_price is
  'What the owner actually paid. 0 means not entered; value and depreciation stay hidden.';
