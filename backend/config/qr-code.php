<?php

return [
    'default' => [
        'size' => 100,
        'margin' => 1,
        'error_correction' => 'L',
        'foreground' => [0, 0, 0, 0],
        'background' => [255, 255, 255, 0],
        'style' => null,
        'eye' => null,
        'encoding' => 'UTF-8',
        'format' => 'png',
        'merge' => [
            'merge' => null,
            'position' => 'center',
            'scale' => 0.2,
        ],
        'gradient' => [
            'start_color' => null,
            'end_color' => null,
            'type' => null,
        ],
        'logo' => [
            'logo' => null,
            'width' => null,
            'height' => null,
        ],
        'label' => [
            'text' => null,
            'font' => null,
            'size' => 16,
            'alignment' => 'center',
            'margin' => [
                'top' => 0,
                'right' => 0,
                'bottom' => 0,
                'left' => 0,
            ],
            'color' => [0, 0, 0, 0],
        ],
        'validate_result' => false,
    ],
    'driver' => 'gd',
];
